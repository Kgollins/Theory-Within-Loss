function mouseMove (object, eventdata)

global mfk fs I J points Tempo c l


for n=1:length(c)
    n
y=round(c(n));
x=round(l(n));

% h1=findobj('Type','axes','Tag','pix');
%     axes(h1)
%     I2(1,1,:) =  I(y,x,:);
%     imshow(I2)

S=x+y;
% figure(2)
% imshow(I(y,x))
% title(gca, ['(X,Y) = ', num2str(C(1,1)), '+',num2str(C(1,2)), ' =',num2str(S)]);



            n1= I(x,y,1);
            n2= I(x,y,2);
            n3= I(x,y,3);
            note1 = im2double(n1)*255;
            note2 = im2double(n2)*255;
            note3 = im2double(n3)*255;
             note=note1+note2+note3;
             
             if note<100
                 note=100;
             end

            freq_div = round((note/100)/2);
            
            val2 = round(note*(460/765));
            
            
            tau_in=3.2; %time constant
            t_in = 0:1/(fs/freq_div):10;
%             envelope_in=exp(t_in/tau_in);
            envelope_in=sin(t_in/tau_in);
            modulated=envelope_in.*mfk((fs/freq_div)*(val2-10):(fs/freq_div)*val2); 
            

             soundsc(modulated,fs/freq_div,24)
         

%  soundsc(note,fs/freq_div,24)
            
            J(x-1,y-1,:)=[255 0 0]; %lower left
            J(x-1,y+1,:)=[255 0 0]; %upper left
            J(x+1,y-1,:)=[255 0 0]; %lower right
            J(x+1,y+1,:)=[255 0 0]; %upper right
            J(x,y-1,:)=[255 0 0]; %down
            J(x,y+1,:)=[255 0 0]; %up
            J(x-1,y,:)=[255 0 0]; %left
            J(x+1,y,:)=[255 0 0]; %right
            J(x,y,:)=[255 0 0]; %mid
            
            imshow(J)
            
            J=I;

pause(Tempo)
end

end

% function mouseMove (object, eventdata,I)
% 
% global p1 p2 p3 p4 p5 p6 p7 p8 p9 p10 I J
% 
% 
% C = get (gca, 'CurrentPoint');
% 
% 
% x=round(C(1,2));
% y=round(C(1,1));
% 
% S=x+y;
% 
% title(gca, ['(X,Y) = ', num2str(C(1,1)), '+',num2str(C(1,2)), ' =',num2str(S)]);
% 
%     if S<200
%         range_sound = 1e6:1.9e6;
%         play(p1,[range_sound(1) range_sound(end)])
%         
%     elseif S>=200 && S<300
%         range_sound = 2e6:2.9e6;
%         play(p2,[range_sound(1) range_sound(end)])
%         
%     elseif S>=300 && S<400
%         range_sound = 3e6:3.9e6;
%         play(p3,[range_sound(1) range_sound(end)])
%         
%     elseif S>=400 && S<500
%         range_sound = 4e6:4.9e6;
%         play(p4,[range_sound(1) range_sound(end)])
%         
%     elseif S>=500 && S<600
%         range_sound = 5e6:5.9e6; 
%         play(p5,[range_sound(1) range_sound(end)])
%     
%     elseif S>=600 && S<700
%         range_sound = 6e6:6.9e6;  
%         play(p6,[range_sound(1) range_sound(end)])
%        
%     elseif S>=700 && S<800
%         range_sound = 7e6:7.9e6;
%         play(p7,[range_sound(1) range_sound(end)])
%         
%     elseif S>=800 && S<900
%         range_sound = 8e6:8.9e6;
%         play(p8,[range_sound(1) range_sound(end)])
%    
%     elseif S>=900 && S<1000
%         range_sound = 9e6:9.9e6;  
%         play(p9,[range_sound(1) range_sound(end)])
% 
%     elseif S>=1000
%         range_sound = 10e6:10.9e6;
%         play(p10,[range_sound(1) range_sound(end)])
%     end
% 
% 
% 
%             J(x-1,y-1,:)=[255 0 0]; %lower left
%             J(x-1,y+1,:)=[255 0 0]; %upper left
%             J(x+1,y-1,:)=[255 0 0]; %lower right
%             J(x+1,y+1,:)=[255 0 0]; %upper right
%             J(x,y-1,:)=[255 0 0]; %down
%             J(x,y+1,:)=[255 0 0]; %up
%             J(x-1,y,:)=[255 0 0]; %left
%             J(x+1,y,:)=[255 0 0]; %right
%             J(x,y,:)=[255 0 0]; %mid
%             imshow(J)
%             
%             J=I;
% 
% 
% end
